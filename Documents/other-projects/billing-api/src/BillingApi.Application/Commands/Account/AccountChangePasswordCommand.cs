using MediatR;
using BillingApi.Dto.Authentication;

namespace BillingApi.Application.Commands;

public class AccountChangePasswordCommand : IRequest<Unit>
{
    public PasswordChangeDto PasswordChangeDto { get; set; }
}
