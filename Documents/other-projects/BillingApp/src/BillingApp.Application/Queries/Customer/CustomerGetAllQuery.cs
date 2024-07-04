
using BillingApp.Domain.Entities;
using BillingApp.Dto;
using JHipsterNet.Core.Pagination;
using MediatR;

namespace BillingApp.Application.Queries;

public class CustomerGetAllQuery : IRequest<Page<CustomerDto>>
{
    public IPageable Page { get; set; }
}
