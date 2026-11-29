package com.example.kofistackbe.services;

import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.apache.poi.xslf.usermodel.XMLSlideShow;
import org.apache.poi.xslf.usermodel.XSLFShape;
import org.apache.poi.xslf.usermodel.XSLFSlide;
import org.apache.poi.xslf.usermodel.XSLFTextShape;
import org.apache.poi.xwpf.extractor.XWPFWordExtractor;
import org.apache.poi.xwpf.usermodel.XWPFDocument;
import org.apache.tika.metadata.Metadata;
import org.apache.tika.parser.AutoDetectParser;
import org.apache.tika.parser.ParseContext;
import org.apache.tika.sax.BodyContentHandler;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/**
 * Vytiahne čistý text z nahraných materiálov (PDF, DOCX, PPTX, textové a zdrojové súbory, ostatné cez Tiku),
 * aby ho AI mohla použiť na tvorbu otázok.
 */
@Service
public class TextExtractionService {

    private static final Set<String> TEXT_EXTENSIONS = Set.of(
            "txt", "md", "csv", "json", "xml", "html", "htm", "css",
            "js", "jsx", "ts", "tsx", "java", "py", "c", "cpp", "h", "cs", "kt", "go", "php", "rb", "sql"
    );

    /** Spojí text všetkých súborov, každý s nadpisom podľa názvu súboru. */
    public String extractAll(List<MultipartFile> files) {
        StringBuilder sb = new StringBuilder();
        for (MultipartFile file : files) {
            String text = extract(file);
            if (text == null || text.isBlank()) {
                continue;
            }
            sb.append("\n\n===== ").append(file.getOriginalFilename()).append(" =====\n");
            sb.append(text.strip());
        }
        return sb.toString().strip();
    }

    public String extract(MultipartFile file) {
        String name = file.getOriginalFilename() == null ? "" : file.getOriginalFilename();
        String ext = extensionOf(name);
        try {
            byte[] bytes = file.getBytes();
            return switch (ext) {
                case "pdf" -> pdf(bytes);
                case "docx" -> docx(bytes);
                case "pptx" -> pptx(bytes);
                default -> TEXT_EXTENSIONS.contains(ext) ? new String(bytes, StandardCharsets.UTF_8) : tika(bytes);
            };
        } catch (IOException | RuntimeException e) {
            throw new IllegalArgumentException("Nepodarilo sa prečítať súbor " + name + ": " + e.getMessage(), e);
        }
    }

    private String pdf(byte[] bytes) throws IOException {
        try (PDDocument document = Loader.loadPDF(bytes)) {
            return new PDFTextStripper().getText(document);
        }
    }

    private String docx(byte[] bytes) throws IOException {
        try (InputStream in = new ByteArrayInputStream(bytes);
             XWPFDocument document = new XWPFDocument(in);
             XWPFWordExtractor extractor = new XWPFWordExtractor(document)) {
            return extractor.getText();
        }
    }

    private String pptx(byte[] bytes) throws IOException {
        StringBuilder sb = new StringBuilder();
        try (InputStream in = new ByteArrayInputStream(bytes);
             XMLSlideShow show = new XMLSlideShow(in)) {
            int number = 1;
            for (XSLFSlide slide : show.getSlides()) {
                sb.append("\n--- Slajd ").append(number++).append(" ---\n");
                for (XSLFShape shape : slide.getShapes()) {
                    if (shape instanceof XSLFTextShape textShape) {
                        sb.append(textShape.getText()).append('\n');
                    }
                }
            }
        }
        return sb.toString();
    }

    /** Ostatné formáty (napr. DOC, ODT, RTF) prečíta Apache Tika. */
    private String tika(byte[] bytes) throws IOException {
        try (InputStream in = new ByteArrayInputStream(bytes)) {
            BodyContentHandler handler = new BodyContentHandler(-1);
            new AutoDetectParser().parse(in, handler, new Metadata(), new ParseContext());
            return handler.toString();
        } catch (IOException e) {
            throw e;
        } catch (Exception e) {
            throw new IOException("formát sa nedá prečítať (" + e.getMessage() + ")", e);
        }
    }

    private static String extensionOf(String filename) {
        int dot = filename.lastIndexOf('.');
        return dot < 0 ? "" : filename.substring(dot + 1).toLowerCase(Locale.ROOT);
    }
}
