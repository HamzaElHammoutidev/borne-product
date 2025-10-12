package com.bizsecure.portal.module.invoice.application.service;

import com.bizsecure.portal.module.invoice.application.dto.InvoiceExportOptions;
import com.bizsecure.portal.module.invoice.application.dto.InvoiceSearchFilters;
import com.bizsecure.portal.module.invoice.application.dto.EnhancedInvoiceResponse;
import com.bizsecure.portal.module.invoice.application.port.secondary.InvoiceRepositoryPort;
import com.bizsecure.portal.module.invoice.domain.entity.Invoice;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.StringWriter;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.UUID;

/**
 * Service for exporting invoices in various formats (CSV, Excel, PDF)
 */
@Service
public class InvoiceExportService {
    
    private static final Logger logger = LoggerFactory.getLogger(InvoiceExportService.class);
    
    private final InvoiceSearchService invoiceSearchService;
    
    public InvoiceExportService(InvoiceSearchService invoiceSearchService) {
        this.invoiceSearchService = invoiceSearchService;
    }
    
    /**
     * Export invoices based on the provided options
     */
    public byte[] exportInvoices(UUID businessId, InvoiceExportOptions options) {
        logger.info("Exporting invoices for business {} in {} format", businessId, options.getFormat());
        
        // Build search filters from export options
        InvoiceSearchFilters filters = buildSearchFiltersFromOptions(businessId, options);
        
        // Get invoices based on filters
        List<Invoice> invoices = getInvoicesForExport(filters);
        
        // Export based on format
        return switch (options.getFormat()) {
            case "csv" -> exportToCsv(invoices, options);
            case "excel" -> exportToExcel(invoices, options);
            case "pdf" -> exportToPdf(invoices, options);
            default -> throw new IllegalArgumentException("Unsupported export format: " + options.getFormat());
        };
    }
    
    /**
     * Build search filters from export options
     */
    private InvoiceSearchFilters buildSearchFiltersFromOptions(UUID businessId, InvoiceExportOptions options) {
        InvoiceSearchFilters filters = new InvoiceSearchFilters();
        filters.setBusinessId(businessId);
        
        // Apply date range filter
        if (options.getDateRange() != null) {
            filters.setIssueDateFrom(LocalDate.parse(options.getDateRange().getFrom()));
            filters.setIssueDateTo(LocalDate.parse(options.getDateRange().getTo()));
        }
        
        // Apply status filter
        if (options.getStatusFilter() != null && !options.getStatusFilter().isEmpty()) {
            filters.setStatus(options.getStatusFilter());
        }
        
        // Apply client filter
        if (options.getClientFilter() != null && !options.getClientFilter().isEmpty()) {
            filters.setClientId(options.getClientFilter().stream()
                .map(UUID::fromString)
                .collect(java.util.stream.Collectors.toList()));
        }
        
        // Apply currency filter
        if (options.getCurrency() != null) {
            filters.setCurrency(List.of(options.getCurrency()));
        }
        
        return filters;
    }
    
    /**
     * Get invoices for export (without pagination)
     */
    private List<Invoice> getInvoicesForExport(InvoiceSearchFilters filters) {
        // For export, we want all matching invoices, so we set a high limit
        filters.setLimit(10000); // Maximum 10,000 invoices for export
        filters.setPage(1);
        
        // Use the search service to get filtered results
        var result = invoiceSearchService.searchInvoices(filters.getBusinessId(), filters);
        
        // Convert EnhancedInvoiceResponse to Invoice domain objects
        // TODO: This is a temporary solution - in a real implementation, 
        // the search service should return domain objects directly
        return result.getData().stream()
            .map(this::mapToDomainInvoice)
            .collect(java.util.stream.Collectors.toList());
    }
    
    /**
     * Map EnhancedInvoiceResponse to Invoice domain object
     * TODO: This is a temporary mapping - should be improved
     */
    private Invoice mapToDomainInvoice(EnhancedInvoiceResponse response) {
        // This is a placeholder implementation
        // In a real implementation, you would properly map the response to domain object
        // For now, we'll create a minimal Invoice object
        return new Invoice(
            response.getId(),
            response.getBusinessId(),
            response.getClientId(),
            response.getQuoteId(),
            new com.bizsecure.portal.module.invoice.domain.valueobject.InvoiceNumber(response.getInvoiceNumber()),
            response.getIssueDate(),
            response.getDueDate(),
            com.bizsecure.portal.module.invoice.domain.valueobject.InvoiceStatus.fromCode(response.getStatus()),
            new com.bizsecure.portal.module.invoice.domain.valueobject.Money(response.getSubtotal()),
            new com.bizsecure.portal.module.invoice.domain.valueobject.Money(response.getTotalVat()),
            new com.bizsecure.portal.module.invoice.domain.valueobject.Money(response.getTotalAmount()),
            new com.bizsecure.portal.module.invoice.domain.valueobject.Money(response.getPaidAmount()),
            response.getPaymentTerms(),
            response.getNotes(),
            response.getCreatedAt(),
            response.getUpdatedAt()
        );
    }
    
    /**
     * Export invoices to CSV format
     */
    private byte[] exportToCsv(List<Invoice> invoices, InvoiceExportOptions options) {
        try (StringWriter writer = new StringWriter()) {
            // Write CSV header
            writeCsvHeader(writer, options);
            
            // Write invoice data
            for (Invoice invoice : invoices) {
                writeCsvInvoiceRow(writer, invoice, options);
            }
            
            return writer.toString().getBytes("UTF-8");
        } catch (IOException e) {
            logger.error("Error exporting to CSV", e);
            throw new RuntimeException("Failed to export to CSV", e);
        }
    }
    
    /**
     * Write CSV header
     */
    private void writeCsvHeader(StringWriter writer, InvoiceExportOptions options) throws IOException {
        writer.append("Invoice Number,Client Name,Client Email,Issue Date,Due Date,Status,Priority,");
        writer.append("Subtotal,VAT,Total Amount,Paid Amount,Remaining Amount,Currency");
        
        if (options.isIncludeItems()) {
            writer.append(",Items Count");
        }
        
        if (options.isIncludePayments()) {
            writer.append(",Payments Count");
        }
        
        if (options.isIncludeClientDetails()) {
            writer.append(",Client Phone,Client Address");
        }
        
        writer.append("\n");
    }
    
    /**
     * Write CSV invoice row
     */
    private void writeCsvInvoiceRow(StringWriter writer, Invoice invoice, InvoiceExportOptions options) throws IOException {
        writer.append(escapeCsvField(invoice.getInvoiceNumber().getValue())).append(",");
        writer.append(escapeCsvField("Client Name")).append(","); // TODO: Get actual client name
        writer.append(escapeCsvField("client@example.com")).append(","); // TODO: Get actual client email
        writer.append(invoice.getIssueDate().format(DateTimeFormatter.ISO_LOCAL_DATE)).append(",");
        writer.append(invoice.getDueDate() != null ? 
            invoice.getDueDate().format(DateTimeFormatter.ISO_LOCAL_DATE) : "").append(",");
        writer.append(invoice.getStatus().getCode()).append(",");
        writer.append("medium").append(","); // TODO: Get actual priority
        writer.append(invoice.getSubtotal().getAmount().toString()).append(",");
        writer.append(invoice.getTotalVat().getAmount().toString()).append(",");
        writer.append(invoice.getTotalAmount().getAmount().toString()).append(",");
        writer.append(invoice.getPaidAmount().getAmount().toString()).append(",");
        writer.append(invoice.getRemainingAmount().getAmount().toString()).append(",");
        writer.append("EUR"); // TODO: Get actual currency
        
        if (options.isIncludeItems()) {
            writer.append(",").append(String.valueOf(invoice.getItems().size()));
        }
        
        if (options.isIncludePayments()) {
            writer.append(",").append(String.valueOf(invoice.getPayments().size()));
        }
        
        if (options.isIncludeClientDetails()) {
            writer.append(",").append(escapeCsvField("")).append(","); // Client phone
            writer.append(escapeCsvField("")); // Client address
        }
        
        writer.append("\n");
    }
    
    /**
     * Escape CSV field
     */
    private String escapeCsvField(String field) {
        if (field == null) return "";
        if (field.contains(",") || field.contains("\"") || field.contains("\n")) {
            return "\"" + field.replace("\"", "\"\"") + "\"";
        }
        return field;
    }
    
    /**
     * Export invoices to Excel format
     */
    private byte[] exportToExcel(List<Invoice> invoices, InvoiceExportOptions options) {
        try (Workbook workbook = new XSSFWorkbook()) {
            // Create main sheet
            Sheet sheet = workbook.createSheet("Invoices");
            
            // Create header style
            CellStyle headerStyle = createHeaderStyle(workbook);
            CellStyle dataStyle = createDataStyle(workbook);
            
            // Write header
            Row headerRow = sheet.createRow(0);
            writeExcelHeader(headerRow, headerStyle, options);
            
            // Write invoice data
            int rowNum = 1;
            for (Invoice invoice : invoices) {
                Row row = sheet.createRow(rowNum++);
                writeExcelInvoiceRow(row, dataStyle, invoice, options);
            }
            
            // Auto-size columns
            for (int i = 0; i < headerRow.getLastCellNum(); i++) {
                sheet.autoSizeColumn(i);
            }
            
            // Convert to byte array
            try (ByteArrayOutputStream outputStream = new ByteArrayOutputStream()) {
                workbook.write(outputStream);
                return outputStream.toByteArray();
            }
        } catch (IOException e) {
            logger.error("Error exporting to Excel", e);
            throw new RuntimeException("Failed to export to Excel", e);
        }
    }
    
    /**
     * Create header style for Excel
     */
    private CellStyle createHeaderStyle(Workbook workbook) {
        CellStyle style = workbook.createCellStyle();
        Font font = workbook.createFont();
        font.setBold(true);
        font.setColor(IndexedColors.WHITE.getIndex());
        style.setFont(font);
        style.setFillForegroundColor(IndexedColors.DARK_BLUE.getIndex());
        style.setFillPattern(FillPatternType.SOLID_FOREGROUND);
        style.setBorderBottom(BorderStyle.THIN);
        style.setBorderTop(BorderStyle.THIN);
        style.setBorderRight(BorderStyle.THIN);
        style.setBorderLeft(BorderStyle.THIN);
        return style;
    }
    
    /**
     * Create data style for Excel
     */
    private CellStyle createDataStyle(Workbook workbook) {
        CellStyle style = workbook.createCellStyle();
        style.setBorderBottom(BorderStyle.THIN);
        style.setBorderTop(BorderStyle.THIN);
        style.setBorderRight(BorderStyle.THIN);
        style.setBorderLeft(BorderStyle.THIN);
        return style;
    }
    
    /**
     * Write Excel header
     */
    private void writeExcelHeader(Row headerRow, CellStyle headerStyle, InvoiceExportOptions options) {
        int cellNum = 0;
        headerRow.createCell(cellNum++).setCellValue("Invoice Number");
        headerRow.createCell(cellNum++).setCellValue("Client Name");
        headerRow.createCell(cellNum++).setCellValue("Client Email");
        headerRow.createCell(cellNum++).setCellValue("Issue Date");
        headerRow.createCell(cellNum++).setCellValue("Due Date");
        headerRow.createCell(cellNum++).setCellValue("Status");
        headerRow.createCell(cellNum++).setCellValue("Priority");
        headerRow.createCell(cellNum++).setCellValue("Subtotal");
        headerRow.createCell(cellNum++).setCellValue("VAT");
        headerRow.createCell(cellNum++).setCellValue("Total Amount");
        headerRow.createCell(cellNum++).setCellValue("Paid Amount");
        headerRow.createCell(cellNum++).setCellValue("Remaining Amount");
        headerRow.createCell(cellNum++).setCellValue("Currency");
        
        if (options.isIncludeItems()) {
            headerRow.createCell(cellNum++).setCellValue("Items Count");
        }
        
        if (options.isIncludePayments()) {
            headerRow.createCell(cellNum++).setCellValue("Payments Count");
        }
        
        if (options.isIncludeClientDetails()) {
            headerRow.createCell(cellNum++).setCellValue("Client Phone");
            headerRow.createCell(cellNum++).setCellValue("Client Address");
        }
        
        // Apply header style to all cells
        for (int i = 0; i < cellNum; i++) {
            headerRow.getCell(i).setCellStyle(headerStyle);
        }
    }
    
    /**
     * Write Excel invoice row
     */
    private void writeExcelInvoiceRow(Row row, CellStyle dataStyle, Invoice invoice, InvoiceExportOptions options) {
        int cellNum = 0;
        row.createCell(cellNum++).setCellValue(invoice.getInvoiceNumber().getValue());
        row.createCell(cellNum++).setCellValue("Client Name"); // TODO: Get actual client name
        row.createCell(cellNum++).setCellValue("client@example.com"); // TODO: Get actual client email
        row.createCell(cellNum++).setCellValue(invoice.getIssueDate().format(DateTimeFormatter.ISO_LOCAL_DATE));
        row.createCell(cellNum++).setCellValue(invoice.getDueDate() != null ? 
            invoice.getDueDate().format(DateTimeFormatter.ISO_LOCAL_DATE) : "");
        row.createCell(cellNum++).setCellValue(invoice.getStatus().getCode());
        row.createCell(cellNum++).setCellValue("medium"); // TODO: Get actual priority
        row.createCell(cellNum++).setCellValue(invoice.getSubtotal().getAmount().doubleValue());
        row.createCell(cellNum++).setCellValue(invoice.getTotalVat().getAmount().doubleValue());
        row.createCell(cellNum++).setCellValue(invoice.getTotalAmount().getAmount().doubleValue());
        row.createCell(cellNum++).setCellValue(invoice.getPaidAmount().getAmount().doubleValue());
        row.createCell(cellNum++).setCellValue(invoice.getRemainingAmount().getAmount().doubleValue());
        row.createCell(cellNum++).setCellValue("EUR"); // TODO: Get actual currency
        
        if (options.isIncludeItems()) {
            row.createCell(cellNum++).setCellValue(invoice.getItems().size());
        }
        
        if (options.isIncludePayments()) {
            row.createCell(cellNum++).setCellValue(invoice.getPayments().size());
        }
        
        if (options.isIncludeClientDetails()) {
            row.createCell(cellNum++).setCellValue(""); // Client phone
            row.createCell(cellNum++).setCellValue(""); // Client address
        }
        
        // Apply data style to all cells
        for (int i = 0; i < cellNum; i++) {
            row.getCell(i).setCellStyle(dataStyle);
        }
    }
    
    /**
     * Export invoices to PDF format
     */
    private byte[] exportToPdf(List<Invoice> invoices, InvoiceExportOptions options) {
        // TODO: Implement PDF export using a library like iText or Apache PDFBox
        // For now, return a placeholder
        logger.warn("PDF export not yet implemented");
        return "PDF export not yet implemented".getBytes();
    }
}
