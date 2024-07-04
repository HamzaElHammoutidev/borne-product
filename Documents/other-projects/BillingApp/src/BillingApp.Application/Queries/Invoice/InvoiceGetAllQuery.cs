
using BillingApp.Domain.Entities;
using BillingApp.Dto;
using JHipsterNet.Core.Pagination;
using MediatR;

namespace BillingApp.Application.Queries;

public class InvoiceGetAllQuery : IRequest<Page<InvoiceDto>>
{
    public IPageable Page { get; set; }
}
