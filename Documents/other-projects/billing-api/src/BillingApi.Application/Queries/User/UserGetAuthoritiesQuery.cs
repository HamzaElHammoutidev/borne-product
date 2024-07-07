using MediatR;
using System.Collections.Generic;

namespace BillingApi.Application.Queries;

public class UserGetAuthoritiesQuery : IRequest<IEnumerable<string>>
{
}
