package com.example.kofistackbe.services;


import com.example.kofistackbe.entities.UserEntity;
import com.example.kofistackbe.repositories.UserRepository;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class CustomUserDetailsService implements UserDetailsService {
    private final UserRepository users;

    public CustomUserDetailsService(UserRepository u) { this.users = u; }

    @Override
    public UserDetails loadUserByUsername(String email) {
        UserEntity u = users.findByEmail(email);

        if (u == null) {
            throw new UsernameNotFoundException("User not found");
        }

        var authorities = List.of(new SimpleGrantedAuthority("ROLE_USER"));

        return new User(
                u.getUsername(),
                u.getPassword(),
                authorities
        );
    }
}
