
using AutoMapper;
using System.Linq;
using BillingApp.Domain.Entities;
using BillingApp.Dto;
using BillingApp.Domain.Repositories.Interfaces;
using MediatR;
using System.Threading;
using System.Threading.Tasks;

namespace BillingApp.Application.Queries;

public class PaymentGetQueryHandler : IRequestHandler<PaymentGetQuery, PaymentDto>
{
    private IReadOnlyPaymentRepository _paymentRepository;
    private readonly IMapper _mapper;

    public PaymentGetQueryHandler(
        IMapper mapper,
        IReadOnlyPaymentRepository paymentRepository)
    {
        _mapper = mapper;
        _paymentRepository = paymentRepository;
    }

    public async Task<PaymentDto> Handle(PaymentGetQuery request, CancellationToken cancellationToken)
    {
        var entity = await _paymentRepository.QueryHelper()
            .Include(payment => payment.Invoice)
            .GetOneAsync(payment => payment.Id == request.Id);
        return _mapper.Map<PaymentDto>(entity);
    }
}
