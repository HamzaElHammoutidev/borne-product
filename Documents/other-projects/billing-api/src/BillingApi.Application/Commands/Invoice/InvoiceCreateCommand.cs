
using BillingApi.Domain.Entities;
using MediatR;
using BillingApi.Dto;

namespace BillingApi.Application.Commands;

public class InvoiceCreateCommand : IRequest<Invoice>
{
    public InvoiceDto InvoiceDto { get; set; }
}
