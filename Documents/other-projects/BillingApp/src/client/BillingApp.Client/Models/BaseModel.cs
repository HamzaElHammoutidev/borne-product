using System;
using System.Collections.Generic;

namespace BillingApp.Client.Models;

public class BaseModel<TKey>
{
    public TKey Id { get; set; }
}
