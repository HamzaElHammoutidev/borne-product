package com.bizsecure.portal.module.invoice.application.dto;

import java.util.ArrayList;
import java.util.List;

/**
 * DTO for credit note validation results.
 */
public class CreditNoteValidationResult {

    private boolean valid;
    private List<String> errors;
    private List<String> warnings;

    // Constructors
    public CreditNoteValidationResult() {
        this.valid = true;
        this.errors = new ArrayList<>();
        this.warnings = new ArrayList<>();
    }

    public CreditNoteValidationResult(boolean valid) {
        this.valid = valid;
        this.errors = new ArrayList<>();
        this.warnings = new ArrayList<>();
    }

    public CreditNoteValidationResult(boolean valid, List<String> errors, List<String> warnings) {
        this.valid = valid;
        this.errors = errors != null ? errors : new ArrayList<>();
        this.warnings = warnings != null ? warnings : new ArrayList<>();
    }

    // Getters and Setters
    public boolean isValid() {
        return valid;
    }

    public void setValid(boolean valid) {
        this.valid = valid;
    }

    public List<String> getErrors() {
        return errors;
    }

    public void setErrors(List<String> errors) {
        this.errors = errors != null ? errors : new ArrayList<>();
    }

    public List<String> getWarnings() {
        return warnings;
    }

    public void setWarnings(List<String> warnings) {
        this.warnings = warnings != null ? warnings : new ArrayList<>();
    }

    // Helper methods
    public void addError(String error) {
        if (error != null && !error.trim().isEmpty()) {
            this.errors.add(error);
            this.valid = false;
        }
    }

    public void addWarning(String warning) {
        if (warning != null && !warning.trim().isEmpty()) {
            this.warnings.add(warning);
        }
    }

    public void addErrors(List<String> errors) {
        if (errors != null) {
            for (String error : errors) {
                addError(error);
            }
        }
    }

    public void addWarnings(List<String> warnings) {
        if (warnings != null) {
            for (String warning : warnings) {
                addWarning(warning);
            }
        }
    }

    public boolean hasErrors() {
        return !errors.isEmpty();
    }

    public boolean hasWarnings() {
        return !warnings.isEmpty();
    }

    public String getFirstError() {
        return errors.isEmpty() ? null : errors.get(0);
    }

    public String getFirstWarning() {
        return warnings.isEmpty() ? null : warnings.get(0);
    }

    public static CreditNoteValidationResult valid() {
        return new CreditNoteValidationResult(true);
    }

    public static CreditNoteValidationResult invalid(String error) {
        CreditNoteValidationResult result = new CreditNoteValidationResult(false);
        result.addError(error);
        return result;
    }

    public static CreditNoteValidationResult invalid(List<String> errors) {
        CreditNoteValidationResult result = new CreditNoteValidationResult(false);
        result.addErrors(errors);
        return result;
    }
}
