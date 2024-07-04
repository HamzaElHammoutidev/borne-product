using BillingApp.Domain.Entities;
using MediatR;
using BillingApp.Dto.Authentication;

namespace BillingApp.Application.Commands;

public class AccountResetPasswordFinishCommand : IRequest<User>
{
    public KeyAndPasswordDto KeyAndPasswordDto { get; set; }
}
