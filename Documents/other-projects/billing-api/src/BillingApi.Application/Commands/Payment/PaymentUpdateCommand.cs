
using BillingApi.Domain.Entities;
using MediatR;
using BillingApi.Dto;

namespace BillingApi.Application.Commands;

public class PaymentUpdateCommand : IRequest<Payment>
{
    public PaymentDto PaymentDto { get; set; }
}
