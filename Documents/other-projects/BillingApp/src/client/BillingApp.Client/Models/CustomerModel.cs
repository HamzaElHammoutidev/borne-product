using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;

namespace BillingApp.Client.Models;

public class CustomerModel : BaseModel<long?>
{
    [Required]
    public string Name { get; set; }
    [Required]
    public string Email { get; set; }
    public string? PhoneNumber { get; set; }
    public string? Address { get; set; }
    public IList<InvoiceModel> Invoices { get; set; } = new List<InvoiceModel>();

}
