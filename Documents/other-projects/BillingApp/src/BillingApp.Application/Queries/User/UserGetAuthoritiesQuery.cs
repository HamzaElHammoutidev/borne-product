using MediatR;
using System.Collections.Generic;

namespace BillingApp.Application.Queries;

public class UserGetAuthoritiesQuery : IRequest<IEnumerable<string>>
{
}
