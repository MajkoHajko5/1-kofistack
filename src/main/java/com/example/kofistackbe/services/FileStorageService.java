package com.example.kofistackbe.services;

import com.example.kofistackbe.config.FileStorageProperties;
import com.example.kofistackbe.dto.FileUploadResponse;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Locale;
import java.util.Collection;
import java.util.List;
import java.util.ArrayList;
import java.util.UUID;

@Service
public class FileStorageService {

    private final Path uploadDirectory;
    private final FileStorageProperties properties;

    public FileStorageService(FileStorageProperties properties) {
        this.properties = properties;
        this.uploadDirectory = Paths.get(properties.getUploadDir()).toAbsolutePath().normalize();
    }

    public FileUploadResponse store(MultipartFile file) {
        validate(file);

        String originalFilename = StringUtils.cleanPath(
                file.getOriginalFilename() == null ? "file" : file.getOriginalFilename()
        );
        String extension = extensionOf(originalFilename);
        String id = UUID.randomUUID().toString();
        String storedFilename = id + "." + extension;
        Path target = uploadDirectory.resolve(storedFilename).normalize();

        if (!target.startsWith(uploadDirectory)) {
            throw new IllegalArgumentException("Invalid file path");
        }

        try {
            Files.createDirectories(uploadDirectory);
            try (InputStream inputStream = file.getInputStream()) {
                Files.copy(inputStream, target);
            }
        } catch (IOException exception) {
            throw new IllegalStateException("Could not store file", exception);
        }

        return new FileUploadResponse(
                id,
                originalFilename,
                storedFilename,
                contentTypeOf(file),
                file.getSize()
        );
    }

    public List<FileUploadResponse> storeAll(Collection<MultipartFile> files) {
        if (files == null || files.isEmpty()) {
            throw new IllegalArgumentException("At least one file is required");
        }

        List<FileUploadResponse> uploadedFiles = new ArrayList<>(files.size());
        for (MultipartFile file : files) {
            uploadedFiles.add(store(file));
        }
        return uploadedFiles;
    }

    private void validate(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("File must not be empty");
        }
        if (file.getSize() > properties.getMaxFileSize().toBytes()) {
            throw new IllegalArgumentException("File exceeds the configured maximum size");
        }

        String extension = extensionOf(file.getOriginalFilename());
        if (!properties.getAllowedExtensions().contains(extension)) {
            throw new IllegalArgumentException("Unsupported file type");
        }

        String contentType = contentTypeOf(file);
        if (!isAllowedContentType(extension, contentType)) {
            throw new IllegalArgumentException("Content type does not match the file extension");
        }

        validateSignature(file, extension);
    }

    private boolean isAllowedContentType(String extension, String contentType) {
        if (contentType.equals(MediaType.APPLICATION_OCTET_STREAM_VALUE)) {
            return true;
        }
        if (properties.getTextExtensions().contains(extension) && contentType.startsWith("text/")) {
            return true;
        }
        return properties.getMimeTypes().getOrDefault(extension, java.util.Set.of()).contains(contentType);
    }

    private void validateSignature(MultipartFile file, String extension) {
        if (!extension.equals("pdf") && !extension.equals("docx")) {
            return;
        }

        try (InputStream inputStream = file.getInputStream()) {
            byte[] header = inputStream.readNBytes(4);
            boolean valid = extension.equals("pdf")
                    ? header.length >= 4 && header[0] == '%' && header[1] == 'P' && header[2] == 'D' && header[3] == 'F'
                    : header.length >= 2 && header[0] == 'P' && header[1] == 'K';
            if (!valid) {
                throw new IllegalArgumentException("File content does not match the extension");
            }
        } catch (IOException exception) {
            throw new IllegalArgumentException("Could not inspect file", exception);
        }
    }

    private String extensionOf(String filename) {
        String extension = StringUtils.getFilenameExtension(filename);
        if (extension == null || extension.isBlank()) {
            return "";
        }
        return extension.toLowerCase(Locale.ROOT);
    }

    private String contentTypeOf(MultipartFile file) {
        return file.getContentType() == null
                ? MediaType.APPLICATION_OCTET_STREAM_VALUE
                : file.getContentType().toLowerCase(Locale.ROOT);
    }
}
