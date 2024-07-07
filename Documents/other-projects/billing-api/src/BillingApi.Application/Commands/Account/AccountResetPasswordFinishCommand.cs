using BillingApi.Domain.Entities;
using MediatR;
using BillingApi.Dto.Authentication;

namespace BillingApi.Application.Commands;

public class AccountResetPasswordFinishCommand : IRequest<User>
{
    public KeyAndPasswordDto KeyAndPasswordDto { get; set; }
}
