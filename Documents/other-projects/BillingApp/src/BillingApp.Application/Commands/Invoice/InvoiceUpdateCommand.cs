
using BillingApp.Domain.Entities;
using MediatR;
using BillingApp.Dto;

namespace BillingApp.Application.Commands;

public class InvoiceUpdateCommand : IRequest<Invoice>
{
    public InvoiceDto InvoiceDto { get; set; }
}
