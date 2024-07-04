using MediatR;
using BillingApp.Dto;

namespace BillingApp.Application.Commands;

public class AccountGetQuery : IRequest<UserDto>
{
}
