
using BillingApi.Domain.Entities;
using BillingApi.Dto;
using JHipsterNet.Core.Pagination;
using MediatR;

namespace BillingApi.Application.Queries;

public class CustomerGetAllQuery : IRequest<Page<CustomerDto>>
{
    public IPageable Page { get; set; }
}
