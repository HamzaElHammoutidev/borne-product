
using AutoMapper;
using System.Linq;
using BillingApi.Domain.Entities;
using BillingApi.Domain.Repositories.Interfaces;
using MediatR;
using System.Threading;
using System.Threading.Tasks;

namespace BillingApi.Application.Commands;

public class CustomerCreateCommandHandler : IRequestHandler<CustomerCreateCommand, Customer>
{
    private ICustomerRepository _customerRepository;
    private readonly IMapper _mapper;

    public CustomerCreateCommandHandler(
        IMapper mapper,
        ICustomerRepository customerRepository)
    {
        _mapper = mapper;
        _customerRepository = customerRepository;
    }

    public async Task<Customer> Handle(CustomerCreateCommand command, CancellationToken cancellationToken)
    {
        Customer customer = _mapper.Map<Customer>(command.CustomerDto);
        var entity = await _customerRepository.CreateOrUpdateAsync(customer);
        await _customerRepository.SaveChangesAsync();
        return entity;
    }
}
