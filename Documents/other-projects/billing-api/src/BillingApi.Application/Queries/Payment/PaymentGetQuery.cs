
using System;
using BillingApi.Domain.Entities;
using BillingApi.Dto;
using MediatR;

namespace BillingApi.Application.Queries;

public class PaymentGetQuery : IRequest<PaymentDto>
{
    public long? Id { get; set; }
}
