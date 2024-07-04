using BillingApp.Crosscutting.Enums;
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;

namespace BillingApp.Client.Models;

public class PaymentModel : BaseModel<long?>
{
    [Required]
    public DateTime PaymentDate { get; set; }
    [Required]
    public decimal Amount { get; set; }
    [Required]
    public PaymentMethod PaymentMethod { get; set; }
    public long? InvoiceId { get; set; }

}
