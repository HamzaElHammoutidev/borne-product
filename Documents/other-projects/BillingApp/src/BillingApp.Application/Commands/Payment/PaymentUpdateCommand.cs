
using BillingApp.Domain.Entities;
using MediatR;
using BillingApp.Dto;

namespace BillingApp.Application.Commands;

public class PaymentUpdateCommand : IRequest<Payment>
{
    public PaymentDto PaymentDto { get; set; }
}
