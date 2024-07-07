using BillingApi.Domain.Entities;
using BillingApi.Domain.Services.Interfaces;
using MediatR;
using System.Threading;
using System.Threading.Tasks;

namespace BillingApi.Application.Commands;

public class AccountResetPasswordFinishCommandHandler : IRequestHandler<AccountResetPasswordFinishCommand, User>
{
    private readonly IUserService _userService;

    public AccountResetPasswordFinishCommandHandler(IUserService userService)
    {
        _userService = userService;
    }

    public Task<User> Handle(AccountResetPasswordFinishCommand command, CancellationToken cancellationToken)
    {
        return _userService.CompletePasswordReset(command.KeyAndPasswordDto.NewPassword, command.KeyAndPasswordDto.Key);
    }
}
