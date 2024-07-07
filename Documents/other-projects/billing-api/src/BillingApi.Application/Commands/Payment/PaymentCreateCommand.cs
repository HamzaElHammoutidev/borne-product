
using BillingApi.Domain.Entities;
using MediatR;
using BillingApi.Dto;

namespace BillingApi.Application.Commands;

public class PaymentCreateCommand : IRequest<Payment>
{
    public PaymentDto PaymentDto { get; set; }
}
