
using BillingApp.Domain.Entities;
using BillingApp.Dto;
using JHipsterNet.Core.Pagination;
using MediatR;

namespace BillingApp.Application.Queries;

public class PaymentGetAllQuery : IRequest<Page<PaymentDto>>
{
    public IPageable Page { get; set; }
}
