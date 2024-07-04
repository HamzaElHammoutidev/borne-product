
using System;
using BillingApp.Domain.Entities;
using BillingApp.Dto;
using MediatR;

namespace BillingApp.Application.Queries;

public class PaymentGetQuery : IRequest<PaymentDto>
{
    public long? Id { get; set; }
}
