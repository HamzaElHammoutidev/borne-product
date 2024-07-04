using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace BillingApp.Domain.Entities
{
    [Table("product")]
    public class Product : BaseEntity<long?>
    {
        [Required]
        public string? Name { get; set; }
        public string? Description { get; set; }
        [Required]
        public decimal? Price { get; set; }
        public long? InvoiceId { get; set; }
        public Invoice Invoice { get; set; }

        // jhipster-needle-entity-add-field - JHipster will add fields here, do not remove

        public override bool Equals(object obj)
        {
            if (this == obj) return true;
            if (obj == null || GetType() != obj.GetType()) return false;
            var product = obj as Product;
            if (product?.Id == null || product?.Id == 0 || Id == 0) return false;
            return EqualityComparer<long>.Equals(Id, product.Id);
        }

        public override int GetHashCode()
        {
            return HashCode.Combine(Id);
        }

        public override string ToString()
        {
            return "Product{" +
                    $"ID='{Id}'" +
                    $", Name='{Name}'" +
                    $", Description='{Description}'" +
                    $", Price='{Price}'" +
                    "}";
        }
    }
}
