
using AutoMapper;
using System.Linq;
using BillingApi.Domain.Entities;
using BillingApi.Dto;
using BillingApi.Domain.Repositories.Interfaces;
using MediatR;
using System.Threading;
using System.Threading.Tasks;

namespace BillingApi.Application.Queries;

public class CustomerGetQueryHandler : IRequestHandler<CustomerGetQuery, CustomerDto>
{
    private IReadOnlyCustomerRepository _customerRepository;
    private readonly IMapper _mapper;

    public CustomerGetQueryHandler(
        IMapper mapper,
        IReadOnlyCustomerRepository customerRepository)
    {
        _mapper = mapper;
        _customerRepository = customerRepository;
    }

    public async Task<CustomerDto> Handle(CustomerGetQuery request, CancellationToken cancellationToken)
    {
        var entity = await _customerRepository.QueryHelper()
            .GetOneAsync(customer => customer.Id == request.Id);
        return _mapper.Map<CustomerDto>(entity);
    }
}
