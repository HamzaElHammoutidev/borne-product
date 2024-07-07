
using BillingApi.Domain.Entities;
using BillingApi.Domain.Repositories.Interfaces;
using MediatR;
using System.Threading;
using System.Threading.Tasks;

namespace BillingApi.Application.Commands;

public class PaymentDeleteCommandHandler : IRequestHandler<PaymentDeleteCommand, Unit>
{
    private IPaymentRepository _paymentRepository;

    public PaymentDeleteCommandHandler(
        IPaymentRepository paymentRepository)
    {
        _paymentRepository = paymentRepository;
    }

    public async Task<Unit> Handle(PaymentDeleteCommand command, CancellationToken cancellationToken)
    {
        await _paymentRepository.DeleteByIdAsync(command.Id);
        await _paymentRepository.SaveChangesAsync();
        return Unit.Value;
    }
}
