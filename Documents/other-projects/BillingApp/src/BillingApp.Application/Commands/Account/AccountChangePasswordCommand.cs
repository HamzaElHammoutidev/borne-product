using MediatR;
using BillingApp.Dto.Authentication;

namespace BillingApp.Application.Commands;

public class AccountChangePasswordCommand : IRequest<Unit>
{
    public PasswordChangeDto PasswordChangeDto { get; set; }
}
