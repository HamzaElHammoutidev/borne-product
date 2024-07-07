using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace BillingApi.Domain.Entities
{
    [Table("customer")]
    public class Customer : BaseEntity<long?>
    {
        [Required]
        public string? Name { get; set; }
        [Required]
        public string? Email { get; set; }
        public string? PhoneNumber { get; set; }
        public string? Address { get; set; }
        public IList<Invoice> Invoices { get; set; } = new List<Invoice>();

        // jhipster-needle-entity-add-field - JHipster will add fields here, do not remove

        public override bool Equals(object obj)
        {
            if (this == obj) return true;
            if (obj == null || GetType() != obj.GetType()) return false;
            var customer = obj as Customer;
            if (customer?.Id == null || customer?.Id == 0 || Id == 0) return false;
            return EqualityComparer<long>.Equals(Id, customer.Id);
        }

        public override int GetHashCode()
        {
            return HashCode.Combine(Id);
        }

        public override string ToString()
        {
            return "Customer{" +
                    $"ID='{Id}'" +
                    $", Name='{Name}'" +
                    $", Email='{Email}'" +
                    $", PhoneNumber='{PhoneNumber}'" +
                    $", Address='{Address}'" +
                    "}";
        }
    }
}
