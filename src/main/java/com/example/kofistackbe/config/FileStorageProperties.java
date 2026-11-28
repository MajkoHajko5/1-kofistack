package com.example.kofistackbe.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.util.unit.DataSize;

import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;

@ConfigurationProperties(prefix = "app.files")
public class FileStorageProperties {
    private String uploadDir;
    private DataSize maxFileSize;
    private Set<String> allowedExtensions = new HashSet<>();
    private Set<String> textExtensions = new HashSet<>();
    private Map<String, Set<String>> mimeTypes = new HashMap<>();

    public String getUploadDir() { return uploadDir; }
    public void setUploadDir(String uploadDir) { this.uploadDir = uploadDir; }
    public DataSize getMaxFileSize() { return maxFileSize; }
    public void setMaxFileSize(DataSize maxFileSize) { this.maxFileSize = maxFileSize; }
    public Set<String> getAllowedExtensions() { return allowedExtensions; }
    public void setAllowedExtensions(Set<String> allowedExtensions) { this.allowedExtensions = allowedExtensions; }
    public Set<String> getTextExtensions() { return textExtensions; }
    public void setTextExtensions(Set<String> textExtensions) { this.textExtensions = textExtensions; }
    public Map<String, Set<String>> getMimeTypes() { return mimeTypes; }
    public void setMimeTypes(Map<String, Set<String>> mimeTypes) { this.mimeTypes = mimeTypes; }
}
