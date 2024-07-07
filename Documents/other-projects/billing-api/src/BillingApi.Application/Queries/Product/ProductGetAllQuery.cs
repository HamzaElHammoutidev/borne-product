
using BillingApi.Domain.Entities;
using BillingApi.Dto;
using JHipsterNet.Core.Pagination;
using MediatR;

namespace BillingApi.Application.Queries;

public class ProductGetAllQuery : IRequest<Page<ProductDto>>
{
    public IPageable Page { get; set; }
}
