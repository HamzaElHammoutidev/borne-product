
using BillingApp.Domain.Entities;
using BillingApp.Domain.Repositories.Interfaces;
using MediatR;
using System.Threading;
using System.Threading.Tasks;

namespace BillingApp.Application.Commands;

public class InvoiceDeleteCommandHandler : IRequestHandler<InvoiceDeleteCommand, Unit>
{
    private IInvoiceRepository _invoiceRepository;

    public InvoiceDeleteCommandHandler(
        IInvoiceRepository invoiceRepository)
    {
        _invoiceRepository = invoiceRepository;
    }

    public async Task<Unit> Handle(InvoiceDeleteCommand command, CancellationToken cancellationToken)
    {
        await _invoiceRepository.DeleteByIdAsync(command.Id);
        await _invoiceRepository.SaveChangesAsync();
        return Unit.Value;
    }
}
