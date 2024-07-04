using System;
using System.Net.Http;
using AutoMapper;
using BillingApp.Client.Models;
using BillingApp.Dto;
using Microsoft.AspNetCore.Components.Authorization;
using Microsoft.Extensions.Configuration;

namespace BillingApp.Client.Services.EntityServices.Payment;

public class PaymentService : AbstractEntityService<PaymentModel, PaymentDto, long?>, IPaymentService
{
    public PaymentService(HttpClient httpClient, AuthenticationStateProvider authenticationStateProvider, IMapper mapper, IConfiguration configuration)
        : base(httpClient, authenticationStateProvider, mapper, configuration, "/api/payments")
    {
    }
}
