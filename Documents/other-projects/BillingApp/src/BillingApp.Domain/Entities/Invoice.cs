using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using BillingApp.Crosscutting.Enums;

namespace BillingApp.Domain.Entities
{
    [Table("invoice")]
    public class Invoice : BaseEntity<long?>
    {
        [Required]
        public string? InvoiceNumber { get; set; }
        [Required]
        public DateTime InvoiceDate { get; set; }
        public DateTime DueDate { get; set; }
        [Required]
        public decimal? TotalAmount { get; set; }
        [Required]
        public InvoiceStatus Status { get; set; }
        public IList<Payment> Payments { get; set; } = new List<Payment>();
        public IList<Product> Products { get; set; } = new List<Product>();
        public long? CustomerId { get; set; }
        public Customer Customer { get; set; }

        // jhipster-needle-entity-add-field - JHipster will add fields here, do not remove

        public override bool Equals(object obj)
        {
            if (this == obj) return true;
            if (obj == null || GetType() != obj.GetType()) return false;
            var invoice = obj as Invoice;
            if (invoice?.Id == null || invoice?.Id == 0 || Id == 0) return false;
            return EqualityComparer<long>.Equals(Id, invoice.Id);
        }

        public override int GetHashCode()
        {
            return HashCode.Combine(Id);
        }

        public override string ToString()
        {
            return "Invoice{" +
                    $"ID='{Id}'" +
                    $", InvoiceNumber='{InvoiceNumber}'" +
                    $", InvoiceDate='{InvoiceDate}'" +
                    $", DueDate='{DueDate}'" +
                    $", TotalAmount='{TotalAmount}'" +
                    $", Status='{Status}'" +
                    "}";
        }
    }
}
