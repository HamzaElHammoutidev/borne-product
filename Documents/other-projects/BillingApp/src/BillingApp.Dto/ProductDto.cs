using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;

namespace BillingApp.Dto
{

    public class ProductDto
    {
        public long? Id { get; set; }
        [Required]
        public string Name { get; set; }
        public string? Description { get; set; }
        [Required]
        public decimal Price { get; set; }
        public long? InvoiceId { get; set; }
        public InvoiceDto Invoice { get; set; }

        // jhipster-needle-dto-add-field - JHipster will add fields here, do not remove
    }
}
