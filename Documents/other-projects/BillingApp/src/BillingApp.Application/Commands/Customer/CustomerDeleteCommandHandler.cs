
using BillingApp.Domain.Entities;
using BillingApp.Domain.Repositories.Interfaces;
using MediatR;
using System.Threading;
using System.Threading.Tasks;

namespace BillingApp.Application.Commands;

public class CustomerDeleteCommandHandler : IRequestHandler<CustomerDeleteCommand, Unit>
{
    private ICustomerRepository _customerRepository;

    public CustomerDeleteCommandHandler(
        ICustomerRepository customerRepository)
    {
        _customerRepository = customerRepository;
    }

    public async Task<Unit> Handle(CustomerDeleteCommand command, CancellationToken cancellationToken)
    {
        await _customerRepository.DeleteByIdAsync(command.Id);
        await _customerRepository.SaveChangesAsync();
        return Unit.Value;
    }
}
