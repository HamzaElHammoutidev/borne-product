
using AutoMapper;
using System.Linq;
using BillingApi.Domain.Entities;
using BillingApi.Domain.Repositories.Interfaces;
using MediatR;
using System.Threading;
using System.Threading.Tasks;

namespace BillingApi.Application.Commands;

public class PaymentCreateCommandHandler : IRequestHandler<PaymentCreateCommand, Payment>
{
    private IPaymentRepository _paymentRepository;
    private readonly IMapper _mapper;

    public PaymentCreateCommandHandler(
        IMapper mapper,
        IPaymentRepository paymentRepository)
    {
        _mapper = mapper;
        _paymentRepository = paymentRepository;
    }

    public async Task<Payment> Handle(PaymentCreateCommand command, CancellationToken cancellationToken)
    {
        Payment payment = _mapper.Map<Payment>(command.PaymentDto);
        var entity = await _paymentRepository.CreateOrUpdateAsync(payment);
        await _paymentRepository.SaveChangesAsync();
        return entity;
    }
}
