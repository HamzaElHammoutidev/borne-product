using System;
using System.Net.Http;
using AutoMapper;
using BillingApp.Client.Models;
using BillingApp.Dto;
using Microsoft.AspNetCore.Components.Authorization;
using Microsoft.Extensions.Configuration;

namespace BillingApp.Client.Services.EntityServices.Invoice;

public class InvoiceService : AbstractEntityService<InvoiceModel, InvoiceDto, long?>, IInvoiceService
{
    public InvoiceService(HttpClient httpClient, AuthenticationStateProvider authenticationStateProvider, IMapper mapper, IConfiguration configuration)
        : base(httpClient, authenticationStateProvider, mapper, configuration, "/api/invoices")
    {
    }
}
