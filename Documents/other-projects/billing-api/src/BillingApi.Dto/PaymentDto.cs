using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using BillingApi.Crosscutting.Enums;

namespace BillingApi.Dto
{

    public class PaymentDto
    {
        public long? Id { get; set; }
        [Required]
        public DateTime PaymentDate { get; set; }
        [Required]
        public decimal Amount { get; set; }
        [Required]
        public PaymentMethod PaymentMethod { get; set; }
        public long? InvoiceId { get; set; }
        public InvoiceDto Invoice { get; set; }

        // jhipster-needle-dto-add-field - JHipster will add fields here, do not remove
    }
}
