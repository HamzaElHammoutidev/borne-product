
using AutoMapper;
using System.Linq;
using BillingApp.Domain.Entities;
using BillingApp.Domain.Repositories.Interfaces;
using MediatR;
using System.Threading;
using System.Threading.Tasks;

namespace BillingApp.Application.Commands;

public class InvoiceUpdateCommandHandler : IRequestHandler<InvoiceUpdateCommand, Invoice>
{
    private IInvoiceRepository _invoiceRepository;
    private readonly IMapper _mapper;

    public InvoiceUpdateCommandHandler(
        IMapper mapper,
        IInvoiceRepository invoiceRepository)
    {
        _mapper = mapper;
        _invoiceRepository = invoiceRepository;
    }

    public async Task<Invoice> Handle(InvoiceUpdateCommand command, CancellationToken cancellationToken)
    {
        Invoice invoice = _mapper.Map<Invoice>(command.InvoiceDto);
        var entity = await _invoiceRepository.CreateOrUpdateAsync(invoice);
        await _invoiceRepository.SaveChangesAsync();
        return entity;
    }
}
