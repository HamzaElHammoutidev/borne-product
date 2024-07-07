
using BillingApi.Domain.Entities;
using BillingApi.Dto;
using JHipsterNet.Core.Pagination;
using MediatR;

namespace BillingApi.Application.Queries;

public class InvoiceGetAllQuery : IRequest<Page<InvoiceDto>>
{
    public IPageable Page { get; set; }
}
