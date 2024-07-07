
using AutoMapper;
using System.Linq;
using BillingApi.Domain.Entities;
using BillingApi.Dto;
using BillingApi.Domain.Repositories.Interfaces;
using MediatR;
using System.Threading;
using System.Threading.Tasks;
using JHipsterNet.Core.Pagination;

namespace BillingApi.Application.Queries;

public class CustomerGetAllQueryHandler : IRequestHandler<CustomerGetAllQuery, Page<CustomerDto>>
{
    private IReadOnlyCustomerRepository _customerRepository;
    private readonly IMapper _mapper;

    public CustomerGetAllQueryHandler(
        IMapper mapper,
        IReadOnlyCustomerRepository customerRepository)
    {
        _mapper = mapper;
        _customerRepository = customerRepository;
    }

    public async Task<Page<CustomerDto>> Handle(CustomerGetAllQuery request, CancellationToken cancellationToken)
    {
        var page = await _customerRepository.QueryHelper()
            .GetPageAsync(request.Page);
        return new Page<CustomerDto>(page.Content.Select(entity => _mapper.Map<CustomerDto>(entity)).ToList(), request.Page, page.TotalElements);
    }
}
