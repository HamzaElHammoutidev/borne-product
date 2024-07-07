using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using BillingApi.Crosscutting.Enums;

namespace BillingApi.Domain.Entities
{
    [Table("payment")]
    public class Payment : BaseEntity<long?>
    {
        [Required]
        public DateTime PaymentDate { get; set; }
        [Required]
        public decimal? Amount { get; set; }
        [Required]
        public PaymentMethod PaymentMethod { get; set; }
        public long? InvoiceId { get; set; }
        public Invoice Invoice { get; set; }

        // jhipster-needle-entity-add-field - JHipster will add fields here, do not remove

        public override bool Equals(object obj)
        {
            if (this == obj) return true;
            if (obj == null || GetType() != obj.GetType()) return false;
            var payment = obj as Payment;
            if (payment?.Id == null || payment?.Id == 0 || Id == 0) return false;
            return EqualityComparer<long>.Equals(Id, payment.Id);
        }

        public override int GetHashCode()
        {
            return HashCode.Combine(Id);
        }

        public override string ToString()
        {
            return "Payment{" +
                    $"ID='{Id}'" +
                    $", PaymentDate='{PaymentDate}'" +
                    $", Amount='{Amount}'" +
                    $", PaymentMethod='{PaymentMethod}'" +
                    "}";
        }
    }
}
