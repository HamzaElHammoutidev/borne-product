using BillingApp.Crosscutting.Enums;
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;

namespace BillingApp.Client.Models;

public class InvoiceModel : BaseModel<long?>
{
    [Required]
    public string InvoiceNumber { get; set; }
    [Required]
    public DateTime InvoiceDate { get; set; }
    public DateTime DueDate { get; set; }
    [Required]
    public decimal TotalAmount { get; set; }
    [Required]
    public InvoiceStatus Status { get; set; }
    public IList<PaymentModel> Payments { get; set; } = new List<PaymentModel>();

    public IList<ProductModel> Products { get; set; } = new List<ProductModel>();

    public long? CustomerId { get; set; }

}
