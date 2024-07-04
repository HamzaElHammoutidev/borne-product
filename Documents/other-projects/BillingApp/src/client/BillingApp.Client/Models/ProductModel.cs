using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;

namespace BillingApp.Client.Models;

public class ProductModel : BaseModel<long?>
{
    [Required]
    public string Name { get; set; }
    public string? Description { get; set; }
    [Required]
    public decimal Price { get; set; }
    public long? InvoiceId { get; set; }

}
