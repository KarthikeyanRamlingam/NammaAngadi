package com.example.shop;

import java.security.Principal;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/addresses")
@RequiredArgsConstructor
public class AddressController {
    private final AddressRepository addresses;
    private final UserRepository users;

    public record AddressRequest(
            @NotBlank @Size(max = 80) String fullName,
            @NotBlank @Pattern(regexp = "^[6-9]\\d{9}$", message = "Enter a valid 10-digit mobile number") String phone,
            @NotBlank @Size(max = 120) String line1,
            @Size(max = 120) String line2,
            @NotBlank @Size(max = 60) String city,
            @NotBlank @Size(max = 60) String state,
            @NotBlank @Pattern(regexp = "^[1-9][0-9]{5}$", message = "Enter a 6-digit PIN code") String pincode,
            Boolean defaultAddress) {}

    public record AddressView(Long id, String fullName, String phone, String line1, String line2,
                              String city, String state, String pincode, boolean defaultAddress) {}

    @GetMapping
    public List<AddressView> list(Principal principal) {
        return addresses.findByUserOrderByIdDesc(user(principal)).stream().map(this::view).toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public AddressView create(@Valid @RequestBody AddressRequest body, Principal principal) {
        User owner = user(principal);
        Address address = new Address();
        address.setUser(owner);
        address.setFullName(body.fullName().trim());
        address.setPhone(body.phone().trim());
        address.setLine1(body.line1().trim());
        address.setLine2(body.line2() == null || body.line2().isBlank() ? null : body.line2().trim());
        address.setCity(body.city().trim());
        address.setState(body.state().trim());
        address.setPincode(body.pincode().trim());
        boolean makeDefault = Boolean.TRUE.equals(body.defaultAddress())
                || addresses.findByUserOrderByIdDesc(owner).isEmpty();
        address.setDefaultAddress(makeDefault);
        if (makeDefault) clearDefault(owner);
        return view(addresses.save(address));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id, Principal principal) {
        Address address = addresses.findByIdAndUser(id, user(principal))
                .orElseThrow(() -> new ResourceNotFoundException("Address not found"));
        addresses.delete(address);
    }

    private void clearDefault(User owner) {
        for (Address address : addresses.findByUserOrderByIdDesc(owner)) {
            if (address.isDefaultAddress()) {
                address.setDefaultAddress(false);
                addresses.save(address);
            }
        }
    }

    private User user(Principal principal) {
        return users.findByEmail(principal.getName())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
    }

    private AddressView view(Address a) {
        return new AddressView(a.getId(), a.getFullName(), a.getPhone(), a.getLine1(), a.getLine2(),
                a.getCity(), a.getState(), a.getPincode(), a.isDefaultAddress());
    }
}
