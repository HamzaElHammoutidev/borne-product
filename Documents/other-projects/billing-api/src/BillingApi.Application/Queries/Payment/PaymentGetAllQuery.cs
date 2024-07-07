
using BillingApi.Domain.Entities;
using BillingApi.Dto;
using JHipsterNet.Core.Pagination;
using MediatR;

namespace BillingApi.Application.Queries;

public class PaymentGetAllQuery : IRequest<Page<PaymentDto>>
{
    public IPageable Page { get; set; }
}
