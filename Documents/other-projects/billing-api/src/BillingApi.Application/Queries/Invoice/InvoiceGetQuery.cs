
using System;
using BillingApi.Domain.Entities;
using BillingApi.Dto;
using MediatR;

namespace BillingApi.Application.Queries;

public class InvoiceGetQuery : IRequest<InvoiceDto>
{
    public long? Id { get; set; }
}
