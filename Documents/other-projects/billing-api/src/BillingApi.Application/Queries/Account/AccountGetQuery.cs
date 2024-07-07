using MediatR;
using BillingApi.Dto;

namespace BillingApi.Application.Commands;

public class AccountGetQuery : IRequest<UserDto>
{
}
