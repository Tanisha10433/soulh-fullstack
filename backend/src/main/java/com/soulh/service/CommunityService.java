package com.soulh.service;

import com.soulh.model.Comment;
import com.soulh.model.Community;
import com.soulh.model.Post;
import com.soulh.model.User;
import com.soulh.repository.CommentRepository;
import com.soulh.repository.CommunityRepository;
import com.soulh.repository.PostRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class CommunityService {

    private final CommunityRepository communityRepository;
    private final PostRepository postRepository;
    private final CommentRepository commentRepository;

    public List<Community> getAllCommunities() {
        return communityRepository.findAll();
    }

    public Community getCommunity(Long id) {
        return communityRepository.findById(id).orElseThrow();
    }

    public Post createPost(Long communityId, User author, String content, String imageUrl) {
        Community community = getCommunity(communityId);
        return postRepository.save(Post.builder()
                .community(community)
                .author(author)
                .content(content)
                .imageUrl(imageUrl)
                .build());
    }

    public List<Post> getCommunityPosts(Long communityId) {
        Community community = getCommunity(communityId);
        return postRepository.findByCommunityOrderByCreatedAtDesc(community);
    }

    public Comment addComment(Long postId, User author, String content) {
        Post post = postRepository.findById(postId).orElseThrow();
        return commentRepository.save(Comment.builder()
                .post(post)
                .author(author)
                .content(content)
                .build());
    }

    public List<Comment> getPostComments(Long postId) {
        Post post = postRepository.findById(postId).orElseThrow();
        return commentRepository.findByPostOrderByCreatedAtAsc(post);
    }
}
