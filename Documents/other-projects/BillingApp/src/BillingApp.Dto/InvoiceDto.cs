using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using BillingApp.Crosscutting.Enums;

namespace BillingApp.Dto
{

    public class InvoiceDto
    {
        public long? Id { get; set; }
        [Required]
        public string InvoiceNumber { get; set; }
        [Required]
        public DateTime InvoiceDate { get; set; }
        public DateTime DueDate { get; set; }
        [Required]
        public decimal TotalAmount { get; set; }
        [Required]
        public InvoiceStatus Status { get; set; }
        public long? CustomerId { get; set; }
        public CustomerDto Customer { get; set; }

        // jhipster-needle-dto-add-field - JHipster will add fields here, do not remove
    }
}
