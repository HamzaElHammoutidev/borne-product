
using System;
using BillingApp.Domain.Entities;
using BillingApp.Dto;
using MediatR;

namespace BillingApp.Application.Queries;

public class InvoiceGetQuery : IRequest<InvoiceDto>
{
    public long? Id { get; set; }
}
