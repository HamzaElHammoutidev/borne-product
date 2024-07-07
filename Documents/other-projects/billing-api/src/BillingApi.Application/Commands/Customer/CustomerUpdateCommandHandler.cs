
using AutoMapper;
using System.Linq;
using BillingApi.Domain.Entities;
using BillingApi.Domain.Repositories.Interfaces;
using MediatR;
using System.Threading;
using System.Threading.Tasks;

namespace BillingApi.Application.Commands;

public class CustomerUpdateCommandHandler : IRequestHandler<CustomerUpdateCommand, Customer>
{
    private ICustomerRepository _customerRepository;
    private readonly IMapper _mapper;

    public CustomerUpdateCommandHandler(
        IMapper mapper,
        ICustomerRepository customerRepository)
    {
        _mapper = mapper;
        _customerRepository = customerRepository;
    }

    public async Task<Customer> Handle(CustomerUpdateCommand command, CancellationToken cancellationToken)
    {
        Customer customer = _mapper.Map<Customer>(command.CustomerDto);
        var entity = await _customerRepository.CreateOrUpdateAsync(customer);
        await _customerRepository.SaveChangesAsync();
        return entity;
    }
}
