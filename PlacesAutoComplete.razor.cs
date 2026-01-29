using Microsoft.AspNetCore.Components;
using WebAwesomeBlazor.Extended;
using WebAwesomeBlazor.Mapping.Google;
using WebAwesomeBlazor.Mapping.Services;

namespace WebAwesomeBlazor.Mapping
{
    public partial class PlacesAutoComplete
    {
        [Parameter]
        public EventCallback<GooglePlace> OnAddressSelected { get; set; }

        [Parameter]
        public EventCallback<string> NewAddressRequested { get; set; }

        [Parameter]
        public LocationBias? LocationBias { get; set; }

        [Parameter]
        public string? Style { get; set; }

        [Parameter]
        public string? Class { get; set; }

        [Parameter]
        public string? PlaceholderText { get; set; }

        [Parameter]
        public bool AllowNew { get; set; } = false;
        [Parameter]
        public bool Disabled { get; set; } = false;
        [Parameter]
        public bool Required { get; set; } = false;
        [Parameter]
        public string? Label { get; set; }
        [Parameter]
        public string? Hint { get; set; }

        AutoCompleteInput<PlaceSuggestionDto> _autoCompleteInput = default!;


        PlaceSuggestionDto? SelectedAddress { get; set; }

        async Task<PlaceSuggestionDto> AddNewAddress(string Address)
        {
            if (NewAddressRequested.HasDelegate)
                await NewAddressRequested.InvokeAsync(Address);

            return new PlaceSuggestionDto() { PlaceId = "PCA-NEW", Description = Address };

        }

        async Task<List<PlaceSuggestionDto>> SearchAddress(string SearchCriteria)
        {
            return await _googlePlacesWebService.GetPlaceSuggestionsAsync(SearchCriteria, _sessionToken, LocationBias);
        }

        private string _sessionToken = GoogleSessionToken.NewToken();

        private void ResetSession()
        {
            _sessionToken = GoogleSessionToken.NewToken();
        }

        async Task OnSelectedAddressChanged(PlaceSuggestionDto address)
        {
            SelectedAddress = address;

            if (address is not null && address.PlaceId == "PCA-NEW")
            {
                ResetSession();
                return;
            }


            GooglePlace? result = (address is null) ? null : await _googlePlacesWebService.GetPlaceFromIdAsync(address.PlaceId, _sessionToken);


            if (OnAddressSelected.HasDelegate)
                await OnAddressSelected.InvokeAsync(result);

            ResetSession();
        }

        public void SetLocationBias(LocationBias locationBias)
        {
            LocationBias = locationBias;
        }

        public void SetDisplayText(string text)
        {
            _autoCompleteInput.SetValue(new PlaceSuggestionDto() { PlaceId = "PCA-NEW", Description = text });
        }

    }
}
