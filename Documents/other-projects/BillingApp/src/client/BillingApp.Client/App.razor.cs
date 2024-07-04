using Microsoft.AspNetCore.Components;
using BillingApp.Client.Pages.Utils;

namespace BillingApp.Client
{
    public partial class App : ComponentBase
    {
        [Inject]
        public INavigationService NavigationService { get; set; } // Permit to initialize navigation service
    }
}
